import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { HttpException, HttpStatus } from '@nestjs/common';
import { of, throwError } from 'rxjs';
import { AxiosError } from 'axios';
import { Logger } from 'winston';
import { CompaniesService } from './companies.service';
import { Company } from './interfaces/company.interface';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';

describe('CompaniesService', () => {
  let service: CompaniesService;
  let httpService: HttpService;
  let configService: ConfigService;
  let logger: Logger;

  const mockCompanyData: Company[] = [
    {
      id: 1,
      name: 'Romaguera-Crona',
      email: 'Sincere@april.biz',
      phone: '1-770-736-8031',
      website: 'hildegard.org',
      address: {
        street: 'Kulas Light',
        city: 'Gwenborough',
        zipcode: '92998-3874',
      },
    },
    {
      id: 2,
      name: 'Deckow-Crist',
      email: 'Shanna@melissa.tv',
      phone: '9012589482',
      website: 'anastasia.net',
      address: {
        street: 'Hoeger Mall',
        city: 'Wisokyburgh',
        zipcode: '90566-7771',
      },
    },
  ];

  const mockConfig = {
    baseUrl: 'https://jsonplaceholder.typicode.com',
    timeoutMs: 10000,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CompaniesService,
        {
          provide: HttpService,
          useValue: {
            get: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'externalApi.baseUrl') {
                return mockConfig.baseUrl;
              }
              if (key === 'externalApi.timeoutMs') {
                return mockConfig.timeoutMs;
              }
              return null;
            }),
          },
        },
        {
          provide: WINSTON_MODULE_PROVIDER,
          useValue: {
            info: jest.fn(),
            debug: jest.fn(),
            error: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<CompaniesService>(CompaniesService);
    httpService = module.get<HttpService>(HttpService);
    configService = module.get<ConfigService>(ConfigService);
    logger = module.get<Logger>(WINSTON_MODULE_PROVIDER);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getCompanies', () => {
    it('should return an array of companies', async () => {
      const mockHttpServiceGet = jest.spyOn(httpService, 'get');
      mockHttpServiceGet.mockReturnValue(of({ data: mockCompanyData }));

      const result = await service.getCompanies();

      expect(result).toEqual(mockCompanyData);
      expect(mockHttpServiceGet).toHaveBeenCalledWith(
        'https://jsonplaceholder.typicode.com/users',
        {
          timeout: 10000,
        },
      );
      expect(logger.info).toHaveBeenCalled();
      expect(logger.debug).toHaveBeenCalled();
    });

    it('should return empty array when no companies are returned', async () => {
      const mockHttpServiceGet = jest.spyOn(httpService, 'get');
      mockHttpServiceGet.mockReturnValue(of({ data: null }));

      const result = await service.getCompanies();

      expect(result).toEqual([]);
    });

    it('should handle 502 Bad Gateway error', async () => {
      const mockHttpServiceGet = jest.spyOn(httpService, 'get');
      const axiosError: Partial<AxiosError> = {
        message: 'Network Error',
        response: {
          status: 502,
          data: { error: 'Bad Gateway' },
        } as any,
      };

      mockHttpServiceGet.mockReturnValue(throwError(() => axiosError));

      await expect(service.getCompanies()).rejects.toThrow(HttpException);

      try {
        await service.getCompanies();
      } catch (error) {
        if (error instanceof HttpException) {
          expect(error.getStatus()).toBe(HttpStatus.BAD_GATEWAY);
        }
      }
    });

    it('should handle 500 Internal Server Error', async () => {
      const mockHttpServiceGet = jest.spyOn(httpService, 'get');
      const axiosError: Partial<AxiosError> = {
        message: 'Server Error',
        response: {
          status: 500,
          data: { error: 'Internal Server Error' },
        } as any,
      };

      mockHttpServiceGet.mockReturnValue(throwError(() => axiosError));

      await expect(service.getCompanies()).rejects.toThrow(HttpException);
    });

    it('should use correct base URL', async () => {
      const mockHttpServiceGet = jest.spyOn(httpService, 'get');
      mockHttpServiceGet.mockReturnValue(of({ data: mockCompanyData }));

      await service.getCompanies();

      const callArgs = mockHttpServiceGet.mock.calls[0];
      expect(callArgs[0]).toContain('jsonplaceholder.typicode.com');
    });
  });

  describe('getCompanyById', () => {
    it('should return a single company', async () => {
      const mockHttpServiceGet = jest.spyOn(httpService, 'get');
      mockHttpServiceGet.mockReturnValue(of({ data: mockCompanyData[0] }));

      const result = await service.getCompanyById(1);

      expect(result).toEqual(mockCompanyData[0]);
      expect(mockHttpServiceGet).toHaveBeenCalledWith(
        'https://jsonplaceholder.typicode.com/users/1',
        {
          timeout: 10000,
        },
      );
      expect(logger.info).toHaveBeenCalled();
      expect(logger.debug).toHaveBeenCalled();
    });

    it('should handle 404 Not Found error', async () => {
      const mockHttpServiceGet = jest.spyOn(httpService, 'get');
      const axiosError: Partial<AxiosError> = {
        message: 'Not Found',
        response: {
          status: 404,
          data: { error: 'Not Found' },
        } as any,
      };

      mockHttpServiceGet.mockReturnValue(throwError(() => axiosError));

      await expect(service.getCompanyById(999)).rejects.toThrow(HttpException);

      try {
        await service.getCompanyById(999);
      } catch (error) {
        if (error instanceof HttpException) {
          expect(error.getStatus()).toBe(404);
        }
      }
    });

    it('should use correct URL with company ID', async () => {
      const mockHttpServiceGet = jest.spyOn(httpService, 'get');
      mockHttpServiceGet.mockReturnValue(of({ data: mockCompanyData[0] }));

      await service.getCompanyById(5);

      const callArgs = mockHttpServiceGet.mock.calls[0];
      expect(callArgs[0]).toBe('https://jsonplaceholder.typicode.com/users/5');
    });

    it('should handle network errors gracefully', async () => {
      const mockHttpServiceGet = jest.spyOn(httpService, 'get');
      const axiosError: Partial<AxiosError> = {
        message: 'Network timeout',
        response: undefined,
      };

      mockHttpServiceGet.mockReturnValue(throwError(() => axiosError));

      await expect(service.getCompanyById(1)).rejects.toThrow(HttpException);

      try {
        await service.getCompanyById(1);
      } catch (error) {
        if (error instanceof HttpException) {
          expect(error.getStatus()).toBe(HttpStatus.BAD_GATEWAY);
        }
      }
    });
  });

  describe('Error Handling', () => {
    it('should log errors with correct information', async () => {
      const mockHttpServiceGet = jest.spyOn(httpService, 'get');
      const axiosError: Partial<AxiosError> = {
        message: 'Connection Error',
        response: {
          status: 503,
          data: { error: 'Service Unavailable' },
        } as any,
      };

      mockHttpServiceGet.mockReturnValue(throwError(() => axiosError));

      try {
        await service.getCompanies();
      } catch (error) {
        // Error is expected
      }

      expect(logger.error).toHaveBeenCalled();
    });

    it('should throw HttpException with proper structure', async () => {
      const mockHttpServiceGet = jest.spyOn(httpService, 'get');
      const axiosError: Partial<AxiosError> = {
        message: 'API Error',
        response: {
          status: 502,
          data: { error: 'Bad Gateway' },
        } as any,
      };

      mockHttpServiceGet.mockReturnValue(throwError(() => axiosError));

      try {
        await service.getCompanies();
      } catch (error) {
        if (error instanceof HttpException) {
          const response = error.getResponse() as any;
          expect(response).toHaveProperty('statusCode');
          expect(response).toHaveProperty('message');
          expect(response).toHaveProperty('error');
        }
      }
    });
  });
});
